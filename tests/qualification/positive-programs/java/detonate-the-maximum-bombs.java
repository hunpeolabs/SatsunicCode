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
List<Object> raw=list(d.get("bombs"));long[][] bombs=new long[raw.size()][];for(int i=0;i<bombs.length;i++)bombs[i]=arr(raw.get(i));int best=0;for(int start=0;start<bombs.length;start++){boolean[] seen=new boolean[bombs.length];List<Integer> q=new ArrayList<>();q.add(start);seen[start]=true;for(int i=0;i<q.size();i++){long[] a=bombs[q.get(i)];for(int j=0;j<bombs.length;j++)if(!seen[j]){long dx=a[0]-bombs[j][0],dy=a[1]-bombs[j][1];if(dx*dx+dy*dy<=a[2]*a[2]){seen[j]=true;q.add(j);}}}best=Math.max(best,q.size());}return best;
    }
}
