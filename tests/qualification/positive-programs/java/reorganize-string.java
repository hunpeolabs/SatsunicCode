import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static PriorityQueue<int[]> letters(){return new PriorityQueue<>((a,b)->a[1]==b[1]?Integer.compare(a[0],b[0]):Integer.compare(b[1],a[1]));}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Map<Character,Integer> counts=new HashMap<>();for(char c:str(d.get("text")).toCharArray())counts.merge(c,1,Integer::sum);PriorityQueue<int[]> q=letters();for(var e:counts.entrySet())q.add(new int[]{e.getKey(),e.getValue()});int[] prev=null;StringBuilder s=new StringBuilder();while(!q.isEmpty()){int[] a=q.remove();s.append((char)a[0]);a[1]--;if(prev!=null&&prev[1]>0)q.add(prev);prev=a;}return prev!=null&&prev[1]>0?"":s.toString();
    }
}
