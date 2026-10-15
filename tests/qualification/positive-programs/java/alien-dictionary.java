import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> words=list(d.get("words"));Map<Character,Set<Character>> a=new TreeMap<>();for(Object raw:words)for(char c:str(raw).toCharArray())a.computeIfAbsent(c,k->new TreeSet<>());for(int i=1;i<words.size();i++){String x=str(words.get(i-1)),y=str(words.get(i));int j=0;while(j<x.length()&&j<y.length()&&x.charAt(j)==y.charAt(j))j++;if(j==y.length()&&x.length()>y.length())return "";if(j<x.length()&&j<y.length())a.get(x.charAt(j)).add(y.charAt(j));}Map<Character,Integer> degree=new HashMap<>();for(char c:a.keySet())degree.put(c,0);for(Set<Character> vs:a.values())for(char c:vs)degree.put(c,degree.get(c)+1);PriorityQueue<Character> q=new PriorityQueue<>();for(char c:a.keySet())if(degree.get(c)==0)q.add(c);StringBuilder out=new StringBuilder();while(!q.isEmpty()){char c=q.remove();out.append(c);for(char v:a.get(c)){int count=degree.get(v)-1;degree.put(v,count);if(count==0)q.add(v);}}return out.length()==a.size()?out.toString():"";
    }
}
