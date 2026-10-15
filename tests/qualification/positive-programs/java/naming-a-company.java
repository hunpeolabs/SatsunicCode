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
List<Set<String>>g=new ArrayList<>();for(int i=0;i<26;i++)g.add(new HashSet<>());for(Object o:list(d.get("ideas"))){String s=str(o);g.get(s.charAt(0)-'a').add(s.substring(1));}long out=0;for(int i=0;i<26;i++)for(int j=i+1;j<26;j++){int common=0;for(String s:g.get(i))if(g.get(j).contains(s))common++;out+=2L*(g.get(i).size()-common)*(g.get(j).size()-common);}return out;
    }
}
