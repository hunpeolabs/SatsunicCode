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
List<Object>g=list(d.get("grid"));int n=g.size();long[][]sum=new long[n+1][n+1];for(int r=0;r<n;r++)for(int c=0;c<n;c++)sum[r+1][c+1]=num(list(g.get(r)).get(c))+sum[r][c+1]+sum[r+1][c]-sum[r][c];List<Map<String,Object>>nodes=new ArrayList<>();class Build{int go(int r,int c,int size){long s=sum[r+size][c+size]-sum[r][c+size]-sum[r+size][c]+sum[r][c];int id=nodes.size();Map<String,Object>o=new LinkedHashMap<>();o.put("id",id);Object value=null;if(s==0)value=0;else if(s==size*size)value=1;o.put("value",value);o.put("children",null);nodes.add(o);if(s!=0&&s!=size*size){int half=size/2;o.put("children",Arrays.asList(go(r,c,half),go(r,c+half,half),go(r+half,c,half),go(r+half,c+half,half)));}return id;}}new Build().go(0,0,n);Map<String,Object>out=new LinkedHashMap<>();out.put("root",0);out.put("nodes",nodes);return out;
    }
}
